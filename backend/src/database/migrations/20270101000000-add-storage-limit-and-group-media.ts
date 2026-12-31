import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.addColumn("Companies", "storageLimitMb", {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1024
    });
    await queryInterface.addColumn("CompaniesSettings", "downloadGroupMedia", {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "enabled"
    });
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeColumn("CompaniesSettings", "downloadGroupMedia");
    await queryInterface.removeColumn("Companies", "storageLimitMb");
  }
};
