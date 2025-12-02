const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

// MIME types
const mimeTypes = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};

// Function to proxy requests to n8n
function proxyToN8n(req, res, webhookName) {
    const n8nUrl = `https://n8n.srv1088673.hstgr.cloud/webhook/${webhookName}`;

    // Extract query parameters from the original URL
    const url = new URL(req.url, `http://${req.headers.host}`);
    const queryString = url.search;

    const options = {
        hostname: 'n8n.srv1088673.hstgr.cloud',
        port: 443,
        path: `/webhook/${webhookName}${queryString}`,
        method: req.method,
        rejectUnauthorized: false, // Allow self-signed certificates
        headers: {
            'Content-Type': 'application/json',
            ...req.headers
        }
    };

    const n8nReq = https.request(options, (n8nRes) => {
        // Add CORS headers
        const headers = {
            ...n8nRes.headers,
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization'
        };
        res.writeHead(n8nRes.statusCode, headers);
        n8nRes.pipe(res);
    });

    n8nReq.on('error', (error) => {
        console.error('Proxy error:', error);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Failed to proxy request to n8n' }));
    });

    if (req.method === 'POST') {
        req.pipe(n8nReq);
    } else {
        n8nReq.end();
    }
}

// Main handler function for Vercel
module.exports = (req, res) => {
    // Handle CORS preflight requests
    if (req.method === 'OPTIONS') {
        res.writeHead(200, {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            'Access-Control-Max-Age': '86400'
        });
        res.end();
        return;
    }

    // Handle API routes for n8n proxy
    if (req.url && req.url.startsWith('/api/')) {
        console.log(`API request: ${req.method} ${req.url}`);

        if (req.url.startsWith('/api/get-d-order-list') && req.method === 'POST') {
            console.log('Routing to Get_D_OrderList');
            proxyToN8n(req, res, 'Get_D_OrderList');
            return;
        }
        if (req.url.startsWith('/api/post-draft-order') && req.method === 'POST') {
            console.log('Routing to Post_draft_order');
            proxyToN8n(req, res, 'Post_draft_order');
            return;
        }
        if (req.url.startsWith('/api/submit-order') && req.method === 'POST') {
            console.log('Routing to submit_order');
            proxyToN8n(req, res, 'submit_order');
            return;
        }
        if (req.url.startsWith('/api/get-products') && req.method === 'GET') {
            console.log('Routing to get_products');
            proxyToN8n(req, res, 'get_products');
            return;
        }
        if (req.url.startsWith('/api/get-company-info') && req.method === 'POST') {
            console.log('Routing to Get_Comapny_Info');
            proxyToN8n(req, res, 'Get_Comapny_Info');
            return;
        }
        // Add more API routes as needed
        console.log('No matching API route found');
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'API endpoint not found' }));
        return;
    }

    let filePath = path.join(__dirname, req.url === '/' ? 'index.html' : req.url);

    const extname = path.extname(filePath);
    const contentType = mimeTypes[extname] || 'application/octet-stream';

    fs.readFile(filePath, (error, content) => {
        if (error) {
            if (error.code === 'ENOENT') {
                res.writeHead(404, { 'Content-Type': 'text/html' });
                res.end('<h1>404 - File Not Found</h1>', 'utf-8');
            } else {
                res.writeHead(500);
                res.end(`Server Error: ${error.code}`, 'utf-8');
            }
        } else {
            res.writeHead(200, {
                'Content-Type': contentType,
                'Cache-Control': 'no-cache' // Disable caching for development
            });
            res.end(content, 'utf-8');
        }
    });
};