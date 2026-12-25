import {
  Table,
  Column,
  Model,
  PrimaryKey,
  AutoIncrement,
  CreatedAt,
  UpdatedAt,
  ForeignKey,
  BelongsTo,
  AllowNull,
  DataType
} from "sequelize-typescript";

import Company from "./Company";

/** Empresa do BolsoOS ligada a uma empresa do CRM. A chave só existe em hash. */
@Table({ tableName: "PartnerCompanies" })
class PartnerCompany extends Model<PartnerCompany> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Company)
  @AllowNull(false)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @AllowNull(false)
  @Column
  externalId: string;

  @AllowNull(false)
  @Column
  apiKeyHash: string;

  @Column
  whatsappId: number;

  @Column(DataType.TEXT)
  webhookUrl: string;

  @Column
  webhookSecret: string;

  @Column
  lastEventAt: Date;

  @Column(DataType.TEXT)
  lastError: string;

  /** pending | managed | client */
  @Column
  accessMode: string;

  @Column
  clientEmail: string;

  @Column
  activatedAt: Date;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default PartnerCompany;
