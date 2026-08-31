"use strict";import{formatLog as r}from"../formatters.js";export class ConsoleTransport{log(e){const o=r(e,!0);switch(e.level){case"error":console.error(o);break;case"warn":console.warn(o);break;case"info":console.info(o);break;case"debug":console.debug(o);break;default:console.log(o)}}}
//# sourceMappingURL=console.js.map
