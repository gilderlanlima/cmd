import { QueryInterface, DataTypes } from "sequelize";

// O que a barra lateral do cartão de atendimento mostra: connection, queue ou user
module.exports = {
  up: (queryInterface: QueryInterface) => {
    return queryInterface.addColumn("CompaniesSettings", "ticketSideBar", {
      type: DataTypes.STRING,
      defaultValue: "connection",
      allowNull: false
    });
  },

  down: (queryInterface: QueryInterface) => {
    return queryInterface.removeColumn("CompaniesSettings", "ticketSideBar");
  }
};
