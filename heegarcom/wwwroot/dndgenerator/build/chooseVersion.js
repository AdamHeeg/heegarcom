// Guard against injected scripts calling createTreeWalker with non-Node roots.
(function installCreateTreeWalkerGuard() {
  if (window.__ddCreateTreeWalkerGuardInstalled) {
    return;
  }
  if (
    typeof Document === "undefined" ||
    !Document.prototype ||
    typeof Document.prototype.createTreeWalker !== "function"
  ) {
    return;
  }

  var nativeCreateTreeWalker = Document.prototype.createTreeWalker;
  Document.prototype.createTreeWalker = function (root) {
    var fallbackRoot = this.body || this.documentElement || this;
    var safeRoot =
      root && typeof root === "object" && typeof root.nodeType === "number"
        ? root
        : fallbackRoot;
    var args = Array.prototype.slice.call(arguments);
    args[0] = safeRoot;
    return nativeCreateTreeWalker.apply(this, args);
  };

  window.__ddCreateTreeWalkerGuardInstalled = true;
})();

function loadJsScript(filename) {
  if (document.body.contains(document.getElementById("logical"))) {
    document.getElementById("logical").remove();
  } else if (
    document.body.contains(
      document.getElementById("random_versionactiveScript")
    )
  ) {
    document.getElementById("random_versionactiveScript").remove();
  } else if (
    document.body.contains(
      document.getElementById("logical_versionactiveScript")
    )
  ) {
    document.getElementById("logical_versionactiveScript").remove();
  }
  var fileref = document.createElement("script");
  fileref.setAttribute("type", "text/javascript");
  fileref.setAttribute("id", filename + "activeScript");
  fileref.setAttribute("src", "build/" + filename + ".js");
  document.getElementById("scripts").appendChild(fileref);
}

function switchScripts() {
  if (
    document.getElementById("top_button").innerHTML ===
    "Switch to Random Version"
  ) {
    document.getElementById("top_button").innerHTML =
      "Switch to Logical Version";
  } else {
    document.getElementById("top_button").innerHTML =
      "Switch to Random Version";
  }
  if (
    document.body.contains(
      document.getElementById("logical_versionactiveScript")
    ) ||
    document.body.contains(document.getElementById("logical"))
  ) {
    loadJsScript("random_version"); // dynamically load and add this .js file
  } else {
    loadJsScript("logical_version"); // dynamically load and add this .js file
  }
}
