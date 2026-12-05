export function math(value: string): string {
  return `[[${value}]]`;
}

export function plain(value: string): string {
  return value.replace(/\[\[(.+?)\]\]/g, "$1");
}
