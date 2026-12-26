import { QueryInterface, DataTypes } from "sequelize";

// A carteira pode ser so de uma fila (time de pos-vendas) ou de um atendente em uma fila.
module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.changeColumn("ContactWallets", "walletId", {
      type: DataTypes.INTEGER,
      references: { model: "Users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
      allowNull: true
    });
  },

  down: async (queryInterface: QueryInterface) => {
    // Carteiras so de fila nao existem na versao anterior: sao removidas ao voltar.
    await queryInterface.sequelize.query('DELETE FROM "ContactWallets" WHERE "walletId" IS NULL');
    await queryInterface.changeColumn("ContactWallets", "walletId", {
      type: DataTypes.INTEGER,
      references: { model: "Users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
      allowNull: false
    });
  }
};
