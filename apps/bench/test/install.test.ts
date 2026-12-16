import { describe, expect, it } from 'vitest';
import { componentHref, exampleComponents, findComponentEntry, ORDERED_COMPONENTS, searchComponents, VUE_COUNT } from '../src/component-meta.ts';
import { inlinePatternModel, patternCode, reactInstallCommand } from '../src/example-source.ts';
import index from '../src/pattern-index.json';
import { componentSource } from '../src/ui/component-source.ts';
import { exampleSetup, projectSetup } from '../src/ui/install-mode.ts';

const sources = import.meta.glob<string>(
  ['../src/patterns/*.{tsx,vue,ts}', '../src/playground/examples/*.tsx'],
  { eager: true, query: '?raw', import: 'default' },
);
const reactInstall = 'pnpm add @tokenroll/juice';
const vueInstall = 'pnpm add @tokenroll/juice-vue';
const fullSheet = /@tokenroll\/juice(?:-vue)?\/(?:styles|tailwind)\.css/;
const localSheet = "import './components/juice/juice.css';";
const packageImport = /(?:import|from) ['"]@tokenroll\/juice/;

describe('copying Juice into an app', () => {
  it('uses the shared CLI to discover, install and check an existing project', () => {
    const prompt = projectSetup();
    for (const command of ['info --json', 'init', 'doctor --json']) {
      expect(prompt).toContain('npx @tokenroll/juice@latest ' + command);
    }
    expect(prompt).toContain('@tokenroll/juice-vue');
    expect(prompt).toContain('--framework vue');
    expect(prompt).not.toMatch(fullSheet);
  });

  it('pairs the selected framework with its own package and automatic styles', () => {
    for (const entry of ORDERED_COMPONENTS) {
      const react = componentSource(entry, '', false);
      expect(react.install, entry.title).toBe(reactInstall);
      expect(react.importLine, entry.title).toBe(entry.importLine);
      expect(react.context, entry.title).toContain(react.install + '\n');
      expect(react.context, entry.title).not.toMatch(fullSheet);
      expect(react.example, entry.title).toContain("from '@tokenroll/juice'");
      if (!react.supportsVue) continue;

      // A saved React source preference must not change the Vue command or prompt.
      const vue = componentSource(entry, '', true, 'cli');
      expect(vue.install, entry.title).toBe(vueInstall);
      expect(vue.context, entry.title).toContain(vueInstall + '\n');
      expect(vue.context, entry.title).not.toMatch(fullSheet);
      expect(vue.context, entry.title).not.toContain('juice.css');
      expect(vue.importLine, entry.title).toContain("from '@tokenroll/juice-vue'");
      expect(vue.example, entry.title).toContain("from '@tokenroll/juice-vue'");
    }
  });

  it('keeps local source setup independent from package installation', () => {
    for (const entry of ORDERED_COMPONENTS) {
      const cli = componentSource(entry, '', false, 'cli');
      expect(cli.example, entry.title).toMatch(/^'use client';/);
      expect(cli.example.split(localSheet), entry.title).toHaveLength(2);
      expect(cli.importLine, entry.title).toContain(localSheet);
      expect(cli.importLine, entry.title).toContain("from './components/juice/");
      expect(cli.example, entry.title).not.toMatch(packageImport);
      expect(cli.context, entry.title).toContain('motion@14');
      expect(cli.context, entry.title).not.toContain('@latest init');
      if (!entry.shadcnItem) continue;

      const registry = componentSource(entry, '', false, 'shadcn');
      expect(registry.install, entry.title).toContain('npx shadcn@latest add ');
      expect(registry.example, entry.title).not.toMatch(packageImport);
      expect(registry.example, entry.title).not.toContain(localSheet);
      expect(registry.importLine, entry.title).not.toContain(localSheet);
      expect(registry.context, entry.title).not.toContain('@latest init');
    }
    const button = findComponentEntry('button')!;
    expect(componentSource(button, '', false, 'cli').install).toContain('--dir components/juice');
  });

  it('finds the native pagination example by Vue export and keeps its layout CSS', () => {
    const entry = searchComponents('JPagination')[0]!;
    expect(entry.block.id).toBe('nav-pagination');
    expect(exampleComponents(entry).vueComponents).toEqual(expect.arrayContaining(['JBreadcrumbs', 'JPagination']));
    const vue = componentSource(entry, '', true);
    expect(vue.install).toBe(vueInstall);
    expect(vue.example).toContain("import '@tokenroll/juice-vue/styles/examples.css';");
    expect(vue.importLine).toContain('JPagination');
    expect(vue.context).toContain('nextPage');
  });

  it('opens native Vue matches directly and never links to a missing renderer', () => {
    expect(searchComponents('Vue 3')).toHaveLength(VUE_COUNT);
    for (const name of ['JPagination', 'jpagination', 'J Breadcrumbs', 'pagination vue', 'Vue 3 pagination']) {
      expect(componentHref(searchComponents(name)[0]!, name)).toBe('#/components/nav-pagination?framework=vue');
    }
    for (const entry of ORDERED_COMPONENTS) {
      const path = '#/components/' + entry.block.id;
      expect(componentHref(entry)).toBe(path);
      expect(componentHref(entry, '', true)).toBe(path + (exampleComponents(entry).vueComponents ? '?framework=vue' : ''));
      for (const name of exampleComponents(entry).vueComponents ?? []) {
        expect(componentHref(entry, name)).toBe(path + '?framework=vue');
      }
    }
  });

  it('adds dependencies only for direct imports in playground files', () => {
    const command = (name: string) => reactInstallCommand(sources['../src/playground/examples/' + name + '.tsx']!);
    expect(command('SpringSwitch')).toBe(reactInstall);
    expect(command('Counter')).toBe(reactInstall + ' lucide-react');
    expect(command('VoiceCapsule')).toBe(reactInstall + ' lucide-react');
    expect(reactInstallCommand("import { animate } from 'motion/react';")).toBe(reactInstall + ' motion@14');
    for (const [path, code] of Object.entries(sources)) expect(code, path).not.toMatch(fullSheet);
  });

  it('keeps workflow imports, instructions and one-file models aligned in every mode', () => {
    for (const pattern of index) {
      const file = '../src/patterns/' + pattern.id;
      const source = inlinePatternModel(sources[file + '.tsx']!, sources[file + '-model.ts']);
      const npm = patternCode(pattern, source, 'npm');
      const cli = patternCode(pattern, source, 'cli');
      const registry = patternCode(pattern, source, 'shadcn');
      expect(npm.install, pattern.id).toBe(reactInstall + (source.includes("from 'lucide-react'") ? ' lucide-react' : ''));
      expect(npm.code, pattern.id).not.toContain('-model.ts');
      expect(cli.code, pattern.id).toContain(localSheet);
      expect(cli.code, pattern.id).not.toMatch(packageImport);
      expect(registry.code, pattern.id).not.toMatch(packageImport);
      expect(registry.code, pattern.id).not.toContain(localSheet);
      expect(exampleSetup('cli', cli.install)).not.toContain('@latest init');
      expect(exampleSetup('shadcn', registry.install)).not.toContain('@latest init');
      if (pattern.id === 'briefing') {
        expect(npm.code).toContain("import '@tokenroll/juice/styles/briefing.css';");
        expect(registry.code).toContain("import './components/juice/styles/weekly-briefing.css';");
      }
    }
  });
});
