export function formatAmount(amountKobo: number, currency: string = "NGN") {
  const amount = amountKobo / 100;
  if (currency === "NGN") {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(amount);
  }
  return `${amount.toLocaleString("en")} ${currency}`;
}

export function parseFilters(params: URLSearchParams) {
  return {
    dateFrom: params.get("dateFrom"),
    dateTo: params.get("dateTo"),
    vendorType: params.get("vendorType"),
  };
}
