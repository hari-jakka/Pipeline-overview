sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "../model/formatter",
    "sap/m/GroupHeaderListItem",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
], (Controller, formatter, GroupHeaderListItem, Filter, FilterOperator) => {
    "use strict";

    return Controller.extend("eu.aiden.pipelineoverview.pipelineoverview.controller.Overview", {
        formatter: formatter,

        onInit() {
            this._oDepotFilter = this.byId("depotFilter");
            this._depotInitialized = false;

            jQuery.sap.require("sap.ushell.services.UserInfo");
            this.oUserInfoService = sap.ushell.Container.getService("UserInfo");
            this.sUserEmail =
                this.oUserInfoService.getEmail() || 'frank.weerepas@aiden.eu';

            this.initializeDepot();
        },

        getGroup: function (oContext) {
            return `${oContext.getProperty("OrderDoc")}  - ${oContext.getProperty("SupplierName")}`;
        },

        getGroupHeader: function (oGroup) {
            return new GroupHeaderListItem({ title: `${oGroup.key}` });
        },

        initializeDepot: function () {
            const that = this;
            const oDataModel = this.getOwnerComponent().getModel();

            const sEmail = this.sUserEmail;

            console.log(`Initializing depot for: ${sEmail}`);

            oDataModel.setUseBatch(false);
            oDataModel.callFunction("/GetUserDepots", {
                method: "GET",
                urlParameters: {
                    Username: sEmail,
                },
                success: function (oData) {
                    console.log("User depots loaded:", oData.results ? oData.results.length : 0, "depots");

                    const oModel = new sap.ui.model.json.JSONModel();
                    oModel.setData(oData);
                    that._oDepotFilter.setModel(oModel, "depots");

                    const defaultDepot = localStorage.getItem("defaultDepot");
                    const defaultDepotValue = localStorage.getItem("defaultDepotValue");

                    // If the stored depot is no longer in the user's accessible depot list, reset it
                    if (defaultDepot && defaultDepot !== "---" && !oData.results.some((item) => item.Kunnr === defaultDepot)) {
                        console.log("defaultDepot no longer accessible, resetting:", defaultDepot);
                        localStorage.setItem("defaultDepot", "---");
                        localStorage.setItem("defaultDepotValue", "---");
                    }

                    that._depotInitialized = true;

                    if (defaultDepot && defaultDepot !== "---") {
                        that._oDepotFilter.setSelectedKey(defaultDepot);
                        that._oDepotFilter.setValue(defaultDepotValue || defaultDepot);
                        that.onSearch();
                    }
                },
                error: function (oError) {
                    console.log(oError);
                },
            });
        },

        onDepotChange: function (oEvent) {
            this.onSearch();
        },

        onLiveChangeDepot: function () {
            const value = this._oDepotFilter.getValue();

            const filters = [
                new Filter("DepotName", "Contains", value),
                new Filter("City", "Contains", value),
                new Filter("Address", "Contains", value),
                new Filter("Kunnr", "Contains", value),
            ];

            this._oDepotFilter
                .getBinding("suggestionItems")
                .filter(new Filter(filters));
        },

        onSearch: function () {
            var aAllFilters = [];

            const inputValue = this._oDepotFilter.getValue();
            const depot = inputValue
                ? (this._oDepotFilter.getSelectedKey() || localStorage.getItem("defaultDepot"))
                : null;

            if (!depot) {
                if (!inputValue && this._depotInitialized) {
                    // User deliberately cleared the field — reset localStorage
                    localStorage.setItem("defaultDepot", "---");
                    localStorage.setItem("defaultDepotValue", "---");
                }
                console.log("return on search, depot empty");
                return;
            }

            if (
                !this._oDepotFilter
                    .getModel("depots")
                    .getData()
                    .results.some((item) => item.Kunnr == depot)
            ) {
                console.log("depot not found in user list", depot);
                return;
            }

            console.log(`searching for: ${depot}`);

            localStorage.setItem("defaultDepot", depot);
            localStorage.setItem("defaultDepotValue", inputValue);

            aAllFilters.push(new Filter({
                path: "Depot",
                operator: "EQ",
                value1: depot
            }));

            // Subgroup
            const subgroup = this.byId('subgroupFilter').getSelectedKey();

            if (subgroup) aAllFilters.push(new Filter({
                path: "Subgroup",
                operator: "EQ",
                value1: subgroup
            }));

            // Supplier
            const supplier = this.byId('supplierFilter').getSelectedKey();

            if (supplier) aAllFilters.push(new Filter({
                path: "SupplierName",
                operator: "EQ",
                value1: supplier
            }));

            this.byId("subgroupFilter")
                .getBinding("items")
                .filter(new Filter("Depot", "EQ", depot));
            this.byId("supplierFilter")
                .getBinding("items")
                .filter(new Filter("Depot", "EQ", depot));

            const search = this.byId("searchField").getValue();
            if (search) {
                const searchFilter = new Filter({
                    filters: ["OrderDoc",
                        "OrderDocItem",
                        "Supplier",
                        "SupplierName",
                        "CreatedBy",
                        "Material",
                        "MaterialDescription",
                        "Status",
                        "ReferenceDocument",
                        "ReferenceDocumentItem",
                        "Subgroup"].map(column => new Filter(column, FilterOperator.Contains, search))
                });
                aAllFilters.push(searchFilter);
            }

            // Created on
            const createdOnDate = this.byId("createdOnFilter").getDateValue();
            const createdOnSecondDate = this.byId("createdOnFilter").getSecondDateValue();
            if(createdOnDate && createdOnSecondDate) {
                aAllFilters.push(new Filter("CreatedOn", FilterOperator.BT, createdOnDate, createdOnSecondDate));
            }

            // Expected Delivery Date
            const expectedDeliveryDate = this.byId("expectedDeliveryDateFilter").getDateValue();
            const expectedDeliverySecondDate = this.byId("expectedDeliveryDateFilter").getSecondDateValue();
            if(expectedDeliveryDate && expectedDeliverySecondDate) {
                aAllFilters.push(new Filter("ExpectedDlvDate", FilterOperator.BT, expectedDeliveryDate, expectedDeliverySecondDate));
            }

            const oTotalFilter = new Filter({
                filters: aAllFilters,
                and: true,
            });
            console.log(oTotalFilter);
            const binding = this.byId("table").getBinding("items");
            binding.filter(oTotalFilter);
        },
    });
});