import { addLine } from '../cart.js';
// Free samples: choose up to five, the rest disable with a reason announced.
export function initSamples() {
  document.querySelectorAll('[data-samples]').forEach((root) => {
    const boxes = [...root.querySelectorAll('input[type=checkbox]')];
    const count = root.querySelector('[data-sample-count]'); const add = root.querySelector('[data-sample-add]');
    const paint = () => {
      const n = boxes.filter((b) => b.checked).length;
      boxes.forEach((b) => { b.disabled = !b.checked && n >= 5; });
      count.textContent = n >= 5 ? '5 of 5 chosen, that\'s the maximum' : `${n} of 5 chosen`;
      add.disabled = !n;
    };
    root.addEventListener('change', paint);
    add.addEventListener('click', () => {
      const chosen = boxes.filter((b) => b.checked).map((b) => b.value);
      addLine({ key: `samples-${chosen.join('|')}`, handle: 'sample-set', title: 'Free Sample Set', price: 0, image: 'img/shelf-natural', props: { Samples: chosen.join(', ') } });
      boxes.forEach((b) => { b.checked = false; }); paint();
    });
    paint();
  });
}
