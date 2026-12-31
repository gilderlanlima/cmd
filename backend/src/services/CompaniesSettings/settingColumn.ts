import AppError from "../../errors/AppError";
import CompaniesSettings from "../../models/CompaniesSettings";

/** O nome da coluna vai no SQL, então só passa o que existe no modelo. */
const settingColumn = (column: string): string => {
  const protegidas = ["id", "companyId", "createdAt", "updatedAt"];
  if (!Object.keys(CompaniesSettings.rawAttributes).includes(column) || protegidas.includes(column)) {
    throw new AppError("ERR_INVALID_SETTING", 400);
  }
  return column;
};

export default settingColumn;
