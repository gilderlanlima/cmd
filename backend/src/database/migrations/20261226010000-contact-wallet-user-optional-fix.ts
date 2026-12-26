import { QueryInterface } from "sequelize";

// A migracao anterior ficou registrada mas a coluna seguiu obrigatoria; aqui vai em SQL direto (idempotente).
module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      'ALTER TABLE "ContactWallets" ALTER COLUMN "walletId" DROP NOT NULL'
    );
  },

  down: async () => {}
};
