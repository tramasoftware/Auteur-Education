export function money(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(cents / 100);
  } catch {
    return `${currency.toUpperCase()} ${(cents / 100).toFixed(2)}`;
  }
}

export function planCopy(code: string): { title: string; detail: string } {
  if (code === "course_pack_3") {
    return {
      title: "3-course pack",
      detail: "Three courses. One payment. No subscription.",
    };
  }
  return {
    title: "Single course",
    detail: "One payment. No subscription.",
  };
}
