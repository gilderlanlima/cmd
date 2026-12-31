import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.addColumn("Tickets", "urgentAt", { type: DataTypes.DATE, allowNull: true });
    await queryInterface.createTable("CatalogProducts", {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      companyId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "Companies", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      name: { type: DataTypes.STRING(120), allowNull: false },
      price: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      description: { type: DataTypes.TEXT, allowNull: true },
      imagePath: { type: DataTypes.STRING, allowNull: true },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false }
    });
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("CatalogProducts");
    await queryInterface.removeColumn("Tickets", "urgentAt");
  }
};
