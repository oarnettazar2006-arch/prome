// The site of this Mac, over https on the local network, for the stage computer when there is no Internet.
// A browser opens the microphone only on https or on the machine itself: the certificate is made here, by this Mac.
// Started by mac/demarrer.sh --sans-internet. Usage: node mac/reseau_local.mjs <key> <certificate> <port> <site port>
import { readFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";

const [key, cert, port, sitePort] = process.argv.slice(2);

/** Headers that speak about the connection, not about the request: passing them on can make node throw. */
const OF_THE_CONNECTION = ["connection", "keep-alive", "te", "trailer", "upgrade", "expect", "proxy-connection"];

/** The headers for the site. The address is the real one: a neighbour of the network does not choose it. */
function headersOf(request) {
  const headers = { ...request.headers };
  for (const name of OF_THE_CONNECTION) delete headers[name];
  const address = request.socket.remoteAddress ?? "";
  return { ...headers, "x-real-ip": address, "x-forwarded-for": address, "x-forwarded-proto": "https" };
}

const server = https.createServer({ key: readFileSync(key), cert: readFileSync(cert) }, (request, response) => {
  const refuse = (status) => (response.headersSent ? response.destroy() : response.writeHead(status).end());
  // One strange request is refused. It never closes the door for the others.
  try {
    const site = http.request(
      { host: "127.0.0.1", port: Number(sitePort), path: request.url, method: request.method, headers: headersOf(request) },
      (answer) => {
        try {
          response.writeHead(answer.statusCode ?? 502, answer.headers);
          answer.pipe(response);
        } catch {
          refuse(502);
        }
      },
    );
    site.on("error", () => refuse(502));
    response.on("close", () => site.destroy());
    request.pipe(site);
  } catch {
    refuse(400);
  }
});
server.listen(Number(port), "0.0.0.0");
