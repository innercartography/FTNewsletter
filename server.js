const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 3456;

// Provide a mock Express-like response object for our Vercel serverless function
function createResponseMock(res) {
  return {
    status: function (code) {
      res.statusCode = code;
      return this;
    },
    json: function (data) {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(data));
    },
    setHeader: function (name, value) {
      res.setHeader(name, value);
    }
  };
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  let pathname = parsedUrl.pathname;

  // Intercept API routes and pass them to our Vercel functions
  if (pathname.startsWith('/api/')) {
    try {
      const functionName = pathname.replace('/api/', '');
      const handlerPath = `./api/${functionName}.js`;
      
      let handler;
      try {
        handler = require(handlerPath);
      } catch (e) {
        res.statusCode = 404;
        res.end(JSON.stringify({ error: `API Route Not Found: ${functionName}` }));
        return;
      }
      
      // Accumulate POST body since node http does not parse it automatically
      let bodyData = '';
      req.on('data', chunk => {
        bodyData += chunk.toString();
      });
      
      req.on('end', async () => {
        const reqMock = Object.assign(req, { query: parsedUrl.query, body: bodyData });
        const resMock = createResponseMock(res);
        
        try {
          await handler(reqMock, resMock);
        } catch (err) {
          console.error(`Error executing ${functionName} handler:`, err);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err.message }));
        }
      });
      
    } catch (err) {
      console.error('Error in API router:', err);
      res.statusCode = 500;
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // Serve static files
  if (pathname === '/') pathname = '/index.html';
  const ext = path.parse(pathname).ext;
  const mimeType = {
    '.ico': 'image/x-icon',
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.css': 'text/css',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml'
  };

  const filePath = path.join(__dirname, pathname);

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.statusCode = 404;
      res.end(`File not found: ${pathname}`);
      return;
    }

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.statusCode = 500;
        res.end('Error reading file');
      } else {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Content-Type', mimeType[ext] || 'text/plain');
        res.end(data);
      }
    });
  });
});

server.listen(PORT, () => {
  console.log(`[Frontier Tower Builder] Local Hackathon Server running at http://localhost:${PORT}/`);
  console.log(`Serves static files AND executes /api/luma backend natively.`);
});
