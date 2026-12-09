import fsp from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { constants } from "node:fs";
import getName from "./paths.js";
import parseHTML from "./parseHTML.js";
import debug from "debug";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
require("axios-debug-log");
import axios from "axios";

const logIndex = debug("page-loader:index");

const downloadPage = (paramUrl, paramDir = process.cwd()) => {
  let nameFileHTML;
  let nameDirContent;
  let pathToNewFile;
  let pathToNewDir;

  const result = fsp
    .access(paramDir, constants.R_OK | constants.W_OK)
    .then(() => {
      nameFileHTML = getName(paramUrl, "html");
      pathToNewFile = path.join(paramDir, nameFileHTML);
      nameDirContent = getName(paramUrl, "files");
      pathToNewDir = path.join(paramDir, nameDirContent);
    })
    .then(() => {
      return fsp.mkdir(pathToNewDir, { recursive: true });
    })
    .then(() => {
      logIndex("dir create : %s", nameDirContent);
      logIndex("request sent: %s", paramUrl);
      return axios.get(paramUrl);
    })
    .then((response) => {
      logIndex("response status: %s", response.status);
      return response.data;
    })
    .then((html) => {
      logIndex("get base html file");
      return parseHTML(html, pathToNewDir, nameDirContent, paramUrl);
    })
    .then((newHtml) => {
      logIndex("get new html for writing");
      return fsp.writeFile(pathToNewFile, newHtml, "utf-8");
    })
    .then(() => {
      logIndex("new html writed in dir: %s", pathToNewFile);
      return pathToNewFile;
    })
    .catch((error) => {
      logIndex("get error: %s", error.message);
      let message;
      const failedUrl = error.config?.url || paramUrl;
      const promiseDelete = pathToNewDir
        ? fsp.rm(pathToNewDir, { recursive: true, force: true }).catch(() => {})
        : Promise.resolve();
      if (error.code === "EACCES") {
        message = `Ошибка (доступ запрещен): была предпринята попытка доступа к файлу по пути ${error.path} способом, запрещенным его правами доступа: ${error.code}`;
      } else if (error.code === "ENOENT") {
        message = `Ошибка (нет такого файла или каталога): по заданному пути ${error.path} не удалось найти ни один объект (файл или каталог): ${error.code}`;
      } else if (error.response) {
        message = `Ошибка загрузки страницы по указанному url ${failedUrl}, статус: ${error.response.status}`;
      } else if (error.request) {
        message = `Ошибка: запрос был отправлен ${failedUrl}, но ответ от сервера так и не получен`;
      } else {
        message = `Ошибка загрузки страницы по указанному url ${failedUrl}: ${error.message}`;
      }

      return promiseDelete.then(() => {
        throw new Error(message, { cause: error });
      });
    });
  return result;
};

export default downloadPage;
