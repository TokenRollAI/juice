import { expect, it } from 'vitest';
import ts from 'typescript';
import { parse } from 'vue/compiler-sfc';

// Check rendered tags, not the snippets that teach consumers how to use HTML.
// Layout, headings, form semantics, graphics and native scrolling stay native.
const site = import.meta.glob<string>('../src/**/*.{tsx,jsx,vue}', { eager: true, query: '?raw', import: 'default' });
const control = /^(?:(?:m|motion)\.)?(?:a|button|input|select|textarea|dialog|details|summary|progress|meter|kbd)$/;
const simulated = /^(?:button|checkbox|combobox|dialog|link|menuitem|meter|option|progressbar|radio|slider|spinbutton|switch|tab|textbox)$/;

it('builds the website and its React and Vue examples with Juice controls', () => {
  const bypasses: string[] = [];
  function check(file: string, line: number, tag: string, role?: string, click?: boolean) {
    if (control.test(tag) || (/^[a-z]/.test(tag) && (click || simulated.test(role ?? '')))) {
      bypasses.push(file + ':' + line + ' <' + tag + '>');
    }
  }
  for (const [file, text] of Object.entries(site)) {
    if (file.endsWith('.vue')) {
      const { descriptor, errors } = parse(text, { filename: file });
      expect(errors, file).toEqual([]);
      const template = descriptor.template?.ast;
      if (!template) continue;
      function visit(children: NonNullable<typeof template>['children']) {
        for (const node of children) {
          if (!('tag' in node)) continue;
          const role = node.props.find(p => p.name === 'role');
          const click = node.props.some(p => p.name === 'on' && 'arg' in p && p.arg && 'content' in p.arg && p.arg.content === 'click');
          check(file, node.loc.start.line, node.tag, role && 'value' in role ? role.value?.content : undefined, click);
          visit(node.children);
        }
      }
      visit(template.children);
    } else {
      const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      function visit(node: ts.Node) {
        if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
          const attrs = node.attributes.properties.filter(ts.isJsxAttribute);
          const role = attrs.find(p => p.name.getText() === 'role')?.initializer;
          check(file, source.getLineAndCharacterOfPosition(node.getStart()).line + 1, node.tagName.getText(),
            role && ts.isStringLiteral(role) ? role.text : undefined, attrs.some(p => p.name.getText() === 'onClick'));
        }
        ts.forEachChild(node, visit);
      }
      visit(source);
    }
  }
  expect(Object.keys(site)).toContain('../src/App.tsx');
  expect(Object.keys(site).some(file => file.endsWith('.vue'))).toBe(true);
  expect(bypasses).toEqual([]);
});
