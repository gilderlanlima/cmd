import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Web Chat nao pareia sessao: conexoes ja criadas ficaram "Conectando" para sempre.
    await queryInterface.sequelize.query(
      `UPDATE "Whatsapps" SET status = 'CONNECTED' WHERE channel = 'webchat' AND status <> 'CONNECTED'`
    );
  },

  down: async () => {
    // Sem reversao: o estado anterior era um erro.
  }
};
