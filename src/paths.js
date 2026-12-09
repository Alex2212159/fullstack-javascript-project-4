import path from "node:path";
import { domainToUnicode } from "node:url";

const getName = (fullUrl, ext = "extension") => {
  const myURL = new URL(fullUrl);

  const pathName = decodeURIComponent(myURL.pathname);

  const value = path.extname(pathName);

  const hostName = domainToUnicode(myURL.hostname);

  const baseName = value ? pathName.slice(0, -value.length) : pathName;

  const partsURL = hostName + baseName;

  const re = /[^0-9a-zA-Z\u0400-\u04FF]/g;

  const result = partsURL.replace(re, "-");

  const type = {
    html: ".html",
    files: "_files",
    extension: value,
  };

  const resultExt = type[ext] ? type[ext] : type.html;

  return result + resultExt;
};

export default getName;
