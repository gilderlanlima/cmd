import React from "react";

import { makeStyles } from "@material-ui/core/styles";

const useStyles = makeStyles(theme => ({
	contactsHeader: {
		display: "flex",
		alignItems: "center",
		flexWrap: "wrap",
		justifyContent: "space-between",
		gap: theme.spacing(1.5),
		minHeight: 40,
		padding: 0,
		width: "100%",
		minWidth: 0,
		boxSizing: "border-box",
	},
}));

const MainHeader = ({ children }) => {
	const classes = useStyles();

	return <div className={classes.contactsHeader}>{children}</div>;
};

export default MainHeader;
