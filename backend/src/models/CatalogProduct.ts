import { Table, Column, CreatedAt, UpdatedAt, Model, PrimaryKey, AutoIncrement, DataType, ForeignKey } from "sequelize-typescript";
import Company from "./Company";

@Table
class CatalogProduct extends Model<CatalogProduct> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @Column
  name: string;

  @Column(DataType.DECIMAL(12, 2))
  price: number;

  @Column(DataType.TEXT)
  description: string;

  @Column
  imagePath: string;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default CatalogProduct;
