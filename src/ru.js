// Russian count forms, including the 11–14 exception: 21, but 111.
export function wordForm(number, forms) {
  const n = Math.abs(Math.trunc(number)), lastTwo = n % 100, last = n % 10;
  return forms[lastTwo >= 11 && lastTwo <= 14 ? 2 : last === 1 ? 0 : last >= 2 && last <= 4 ? 1 : 2];
}
export const pancakes = n => `${n} ${wordForm(n, ['блин', 'блина', 'блинов'])}`;
export const turns = n => `${n} ${wordForm(n, ['переворот', 'переворота', 'переворотов'])}`;
