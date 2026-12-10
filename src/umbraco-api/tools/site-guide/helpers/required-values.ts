type PageProperty = { alias: string; validation?: { mandatory?: boolean } };

const isEmpty = (value: unknown) => value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);

/**
 * Mandatory properties of the page type that got no value. Umbraco saves such a draft anyway, so without this an
 * assistant can leave a project without its main image and not notice. Properties of compositions are not included.
 */
export function missingRequiredValues(properties: PageProperty[], values: { alias: string; value?: unknown }[] = []): string[] {
  return properties
    .filter((p) => p.validation?.mandatory && !values.some((v) => v.alias === p.alias && !isEmpty(v.value)))
    .map((p) => p.alias);
}
