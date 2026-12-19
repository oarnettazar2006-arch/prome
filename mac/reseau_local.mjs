// The site of this Mac, over https on the local network, for the stage computer when there is no Internet.
// A browser opens the microphone only on https or on the machine itself: the certificate is made here, by this Mac.
// Started by mac/demarrer.sh --sans-internet. Usage: node mac/reseau_local.mjs <key> <certificate> <port> <site port>
import { readFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";

const [key, cert, port, sitePort] = process.argv.slice(2);

const server = https.createServer({ key: readFileSync(key), cert: readFileSync(cert) }, (request, response) => {
  const headers = { ...request.headers, "x-forwarded-for": request.socket.remoteAddress, "x-forwarded-proto": "https" };
  const site = http.request(
    { host: "127.0.0.1", port: Number(sitePort), path: request.url, method: request.method, headers },
    (answer) => {
      response.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(response);
    },
  );
  site.on("error", () => (response.headersSent ? response.destroy() : response.writeHead(502).end()));
  response.on("close", () => site.destroy());
  request.pipe(site);
});
server.listen(Number(port), "0.0.0.0");
