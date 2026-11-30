import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-toggle-switch',
  template: `<button type="button" class="switch" role="switch" [attr.aria-checked]="checked()" [attr.aria-label]="label()" (click)="checkedChange.emit(!checked())"><span class="track"><span class="thumb"></span></span><span>{{ label() }} : {{ checked() ? 'activé' : 'désactivé' }}</span></button>`,
  styles: [`.switch{display:inline-flex;align-items:center;gap:.55rem;border:0;background:transparent;color:var(--text,#f0eff4);font:inherit;cursor:pointer}.track{width:2.5rem;height:1.35rem;padding:.15rem;border-radius:2rem;background:#55515f;transition:background .15s}.thumb{display:block;width:1.05rem;height:1.05rem;border-radius:50%;background:#fff;transition:transform .15s}.switch[aria-checked=true] .track{background:var(--accent,#d4fa57)}.switch[aria-checked=true] .thumb{transform:translateX(1.15rem);background:#17161d}.switch:focus-visible{outline:2px solid var(--accent,#d4fa57);outline-offset:3px;border-radius:4px}`],
})
export class ToggleSwitchComponent { readonly label = input('Activer'); readonly checked = input(false); readonly checkedChange = output<boolean>(); }
