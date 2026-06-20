'use strict';
// Server-related tasks
// Dependencies
var http = require('http');
var https = require('https');
var url = require('url');
var StringDecoder = require('string_decoder').StringDecoder;
var util = require('util');
var debug = util.debuglog('server');

var config = require('./config');
var handlers = require('./handlers');
var helpers = require('./helpers');
var fs = require('fs');
var path = require('path');
var servidores = require('./servidores');

// Instantiate the server module object
var server = {};

// Instantiate the http server
server.httpServer = http.createServer(function(req, res) {
	server.unifiedServer(req, res);
});

// ============================================
// SOCKET.IO — Comunicación en tiempo real
// ============================================

var io = require('socket.io')(server.httpServer);

// Hacer io global para que otros módulos puedan acceder
global.io = io;

var messages = [];

io.sockets.on('connection', function(socket) {
	console.log('WebSocket establecido.');

	/* Chat */
	console.log('Un cliente se ha conectado');
	socket.emit('messages', messages);

	socket.on('new-message', function(data) {
		messages.push(data);
		io.sockets.emit('messages', messages);
	});
	/* Fin Chat */
});

// ============================================
// FUNCIÓN PARA NOTIFICACIONES WEBSOCKET (INTERNA)
// ============================================

server.notificarWebsocket = function(mensaje) {
	if (global.io) {
		global.io.emit('notificacion', {
			mensaje: mensaje,
			timestamp: Date.now(),
			id: Math.random().toString(36).substr(2, 9)
		});
		debug('Notificación websocket enviada:', mensaje);
	} else {
		debug('Error: io no está disponible');
	}
};

// Manejador para notificaciones internas (solo desde localhost)
server.handleNotificacionInterna = function(req, res) {
	var parseUrl = url.parse(req.url, true);
	var mensaje = parseUrl.query.mensaje || 'Notificación';

	try {
		mensaje = decodeURIComponent(mensaje);
	} catch (e) {
		debug('Error decodificando mensaje:', e);
	}

	server.notificarWebsocket(mensaje);

	res.writeHead(200, { 'Content-Type': 'application/json' });
	res.end(JSON.stringify({ ok: true }));
};

// All the server logic for both the http and https server
server.unifiedServer = function(req, res) {
	// Get the URL and parse it
	var parseUrl = url.parse(req.url, true);
	// Get the path
	var path = parseUrl.pathname;
	// Quita los slashes al principio y al final
	var trimmedPath = path.replace(/^\/+|\/+$/g, '');

	// ============================================
	// VERIFICACIÓN ESPECIAL PARA NOTIFICACIONES INTERNAS
	// ============================================
	var clientIp = req.socket.remoteAddress;
	var isLocalhost = clientIp === '::ffff:127.0.0.1' || clientIp === '127.0.0.1' || clientIp === '::1';

	if (trimmedPath === 'api/notificar-websocket' && isLocalhost) {
		server.handleNotificacionInterna(req, res);
		return;
	}

	// Get the query string as an object
	var queryStringObject = parseUrl.query;
	// Get the HTTP Method
	var method = req.method.toLowerCase();
	// Get the headers as an object
	var headers = req.headers;
	// Get the payload, if any
	var decoder = new StringDecoder('utf-8');
	var buffer = '';
	req.on('data', function(data) {
		buffer += decoder.write(data);
	});
	req.on('end', function() {
		buffer += decoder.end();

		// Choose the handler this request should go to
		var chosenHandler = typeof(server.router[trimmedPath]) !== 'undefined' ? server.router[trimmedPath] : handlers.notFound;

		// Si el request es dentro de /public/, usar el handler public
		chosenHandler = trimmedPath.indexOf('public/') > -1 ? handlers.public : chosenHandler;

		// Construct the data object to send to the handler
		var data;
		try {
			data = {
				'trimmedPath': trimmedPath,
				'queryStringObject': queryStringObject,
				'method': method,
				'headers': headers,
				'payload': JSON.parse(buffer),
			};
		} catch(e) {
			data = {
				'trimmedPath': trimmedPath,
				'queryStringObject': queryStringObject,
				'method': method,
				'headers': headers,
				'payload': helpers.parseQueryStringToObject(buffer),
			};
		} finally {
			server.restante(chosenHandler, data, buffer, req, res);
		}
	});
};

server.restante = function(chosenHandler, data, buffer, req, res) {
	chosenHandler(data, function(statusCode, payload, contentType) {
		try {
			contentType = typeof(contentType) == 'string' ? contentType : 'json';
			statusCode = typeof(statusCode) == 'number' ? statusCode : 200;

			var payloadString = '';
			if (contentType == 'json') {
				res.setHeader('Content-Type', 'application/json');
				payload = typeof(payload) == 'object' ? payload : {};
				payloadString = JSON.stringify(payload, null, 2);
			}
			if (contentType == 'html') {
				res.setHeader('Content-Type', 'text/html');
				payloadString = typeof(payload) !== 'undefined' ? payload : '';
			}
			if (contentType == 'favicon') {
				res.setHeader('Content-Type', 'image/x-icon');
				payloadString = typeof(payload) !== 'undefined' ? payload : '';
			}
			if (contentType == 'css') {
				res.setHeader('Content-Type', 'text/css');
				payloadString = typeof(payload) !== 'undefined' ? payload : '';
			}
			if (contentType == 'js') {
				res.setHeader('Content-Type', 'text/javascript');
				payloadString = typeof(payload) !== 'undefined' ? payload : '';
			}
			if (contentType == 'png') {
				res.setHeader('Content-Type', 'image/png');
				payloadString = typeof(payload) !== 'undefined' ? payload : '';
			}
			if (contentType == 'jpg') {
				res.setHeader('Content-Type', 'image/jpeg');
				payloadString = typeof(payload) !== 'undefined' ? payload : '';
			}
			if (contentType == 'plain') {
				res.setHeader('Content-Type', 'text/plain');
				payloadString = typeof(payload) !== 'undefined' ? payload : '';
			}
			if (contentType == 'toJson') {
				res.setHeader('Content-Type', 'application/json');
				payloadString = typeof(payload) !== 'undefined' ? payload : '';
			}

			res.writeHead(statusCode);
			res.end(payloadString);
		} catch(e) {
			console.log(e);
		}

		// Log de la petición
		if (statusCode == 200) {
			debug('\x1b[32m%s\x1b[0m', data.method.toUpperCase() + ' /' + data.trimmedPath + ' ' + statusCode);
		} else {
			debug('\x1b[31m%s\x1b[0m', data.method.toUpperCase() + ' /' + data.trimmedPath + ' ' + statusCode);
		}
	});
};

// Define a request router
server.router = {
	'': handlers.index,
	'ping': handlers.ping,
	'favicon.ico': handlers.favicon,
	'socket.io.min.js': handlers.SocketIoJs,
	'socket.io.min.js.map': handlers.SocketIoJs,
	'public': handlers.public,
	'notificacion': handlers.notificacion,
	'api/chat': borraChat,
	'subir': handlers.subir,
	'bajar': handlers.bajar,
	'luz': handlers.luz,
};

// Borra Chat
function borraChat(data, callback) {
	messages = [];
	io.sockets.emit('messages', messages);
	callback(200);
}

// Init script
server.init = function() {
	server.httpServer.listen(config.httpPort, function() {
		console.log('\x1b[36m%s\x1b[0m', 'The server is listening on port ' + config.httpPort + ' in ' + config.envName + ' mode.');
	});
};

// Export the module
module.exports = server;
