import React from "react";

import { makeStyles } from "@material-ui/core/styles";

const useStyles = makeStyles(theme => ({
	MainHeaderButtonsWrapper: {
		display: "flex",
		flexWrap: "wrap",
		justifyContent: "flex-end",
		alignItems: "center",
		flex: "0 1 auto",
		marginLeft: "auto",
		maxWidth: "100%",
		minWidth: 0,
		rowGap: theme.spacing(1),
		columnGap: theme.spacing(1),
		boxSizing: "border-box",
		"& > *": {
			margin: 0,
		},
		// Todos os botoes do cabecalho com o mesmo tamanho e sem caixa alta.
		"& .MuiButton-root": {
			textTransform: "none",
			minHeight: 34,
			whiteSpace: "nowrap",
		},
		// Campos de busca (estilo "linha") viram campo com borda, igual ao resto do sistema.
		"& .MuiInput-root": {
			height: 34,
			padding: "0 10px",
			borderRadius: 8,
			border: `1px solid ${theme.palette.type === "dark" ? "#4b5563" : "#d1d5db"}`,
			fontSize: "0.875rem",
			backgroundColor: theme.palette.background.paper,
			transition: "border-color 0.2s ease",
			"&:hover": {
				borderColor: theme.palette.type === "dark" ? "#6b7280" : "#9ca3af",
			},
			"&.Mui-focused": {
				borderColor: theme.palette.primary.main,
			},
			"&:before, &:after": {
				display: "none",
			},
		},
		"& .MuiInput-input": {
			padding: "6px 0",
		},
	},
}));

const MainHeaderButtonsWrapper = ({ children }) => {
	const classes = useStyles();

	return <div className={classes.MainHeaderButtonsWrapper}>{children}</div>;
};

export default MainHeaderButtonsWrapper;
