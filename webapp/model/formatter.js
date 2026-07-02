sap.ui.define(["sap/ui/core/format/DateFormat"], function (DateFormat) {
    "use strict";
  
    return {  
      IntegerOrFloat(num) {
        return parseFloat(parseFloat(num).toFixed(3))
          .toString()
          .replace(".", ",");
      },
  
      formatMsTime: function (oTimeObj) {
        console.log("yes we hit this function")

        if (!oTimeObj || oTimeObj.ms == null) {
          return "";
        }
        // Build a Date at UTC midnight + your ms
        var oDate = new Date(Date.UTC(1970, 0, 1) + oTimeObj.ms);
        var oFormatter = DateFormat.getTimeInstance({
          pattern: "HH:mm:ss", // or "HH:mm"
          UTC: true            // since we built a UTC date
        });
        return oFormatter.format(oDate);
      },

    };
  });
  