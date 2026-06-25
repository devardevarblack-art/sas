import { ISODateString } from "../models/dept-class.model";

export function formatDateYYYYMMDD(date: Date | string | null | undefined): ISODateString| '' {
  if (!date) return '';

  const d = typeof date === 'string' ? new Date(date) : date;

  if (isNaN(d.getTime())) {
    throw new Error('Invalid date');
  }

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}` as ISODateString;
}

export function getLastOneMonthRange(): {
  fromDate: string;
  toDate: string;
} {
  const to = new Date();
  const from = new Date();

  from.setMonth(from.getMonth() - 1);

  return {
    fromDate: formatDateYYYYMMDD(from),
    toDate: formatDateYYYYMMDD(to),
  };
}

export function mapToLabelValue<
  T extends Record<string, any>,
  V extends keyof T,
  L extends keyof T
>(
  data: T[],
  valueKey: V,
  labelKey: L
): { label: T[L]; value: T[V] }[] {
  return data.map(item => ({
    value: item[valueKey],
    label: item[labelKey]
  }));
}



