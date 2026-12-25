import React from "react";
import Typography from "@material-ui/core/Typography";

export default function Title(props) {
	return (
		<Typography variant="h4" color="primary" style={{ margin: 0, lineHeight: 1.3 }}>
			{props.children}
		</Typography>
	);
}
