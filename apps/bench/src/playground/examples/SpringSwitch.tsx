'use client';
import { Switch, type JuiceSpring } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';
import './SpringSwitch.css';

export function SpringSwitch({ spring }: { spring: JuiceSpring }) {
  return <Switch id="demo-switch" aria-label="Spring switch" className="s-toggle" spring={spring} defaultChecked />;
}
