import {
  Table,
  Column,
  Model,
  PrimaryKey,
  AutoIncrement,
  CreatedAt,
  UpdatedAt,
  ForeignKey,
  AllowNull
} from "sequelize-typescript";

import Company from "./Company";

/** Link público de conexão (QR Code). Só o hash do token fica guardado. */
@Table({ tableName: "PartnerLinks" })
class PartnerLink extends Model<PartnerLink> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Company)
  @AllowNull(false)
  @Column
  companyId: number;

  @AllowNull(false)
  @Column
  tokenHash: string;

  @AllowNull(false)
  @Column
  expiresAt: Date;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default PartnerLink;
