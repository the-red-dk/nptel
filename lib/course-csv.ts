export function parseCourseCsv(input: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;

  for (let index = 0; index < input.length; index++) {
    const char = input[index];
    if (quoted) {
      if (char === '"' && input[index + 1] === '"') {
        value += '"';
        index++;
      } else if (char === '"') quoted = false;
      else value += char;
    } else if (char === '"' && value.length === 0) quoted = true;
    else if (char === ",") {
      row.push(value.trim());
      value = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[index + 1] === "\n") index++;
      row.push(value.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      value = "";
    } else value += char;
  }

  row.push(value.trim());
  if (row.some(Boolean)) rows.push(row);
  if (quoted) throw new Error("CSV has an unfinished quoted field.");
  if (rows.length < 2) return [];

  const headers = rows[0].map((header) => header.toLowerCase().replace(/[^a-z0-9]/g, ""));
  const column = (...names: string[]) => headers.findIndex((header) => names.includes(header));
  const nameIndex = column("name", "coursename", "title");
  const disciplineIndex = column("discipline", "subject", "department");
  const instituteIndex = column("institute", "institution", "college");
  if (nameIndex < 0 || disciplineIndex < 0) throw new Error("CSV needs name and discipline columns.");

  return rows.slice(1).map((cells) => ({
    name: cells[nameIndex] ?? "",
    discipline: cells[disciplineIndex] ?? "",
    institute: instituteIndex < 0 ? undefined : cells[instituteIndex] || undefined,
  })).filter((course) => course.name && course.discipline);
}
