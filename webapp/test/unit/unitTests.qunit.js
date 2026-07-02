/* global QUnit */
QUnit.config.autostart = false;

sap.ui.getCore().attachInit(function () {
	"use strict";

	sap.ui.require([
		"eu/aiden/pipelineoverview/pipelineoverview/test/unit/AllTests"
	], function () {
		QUnit.start();
	});
});
