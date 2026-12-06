export const THEME_STORAGE_KEY = "resume-builder-theme";

// Runs in <head> before first paint. Dark is the default; light only when
// the visitor has switched to it.
export const themeInitScript = `(function(){try{if(localStorage.getItem("${THEME_STORAGE_KEY}")!=="light")document.documentElement.classList.add("dark")}catch(e){document.documentElement.classList.add("dark")}})()`;
