import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // pending = so envia pelo BolsoOS; managed = gerenciada por mim; client = conta propria do cliente
    await queryInterface.addColumn("PartnerCompanies", "accessMode", {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "pending"
    });
    await queryInterface.addColumn("PartnerCompanies", "clientEmail", {
      type: DataTypes.STRING,
      allowNull: true
    });
    await queryInterface.addColumn("PartnerCompanies", "activatedAt", {
      type: DataTypes.DATE,
      allowNull: true
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeColumn("PartnerCompanies", "activatedAt");
    await queryInterface.removeColumn("PartnerCompanies", "clientEmail");
    await queryInterface.removeColumn("PartnerCompanies", "accessMode");
  }
};
