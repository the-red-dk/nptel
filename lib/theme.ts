export const THEME_KEY = "nptelboard.theme";
export const themeBootstrap = `try{var t=localStorage.getItem("nptelboard.theme");document.documentElement.classList.toggle("dark",t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))}catch(e){}`;
