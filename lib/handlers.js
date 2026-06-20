'use strict';
// Request handlers
// Dependencies
var crypto = require('crypto');
var querystring = require('querystring');
var helpers = require('./helpers');
var http = require('http');
var https = require('https');
var fs = require('fs');
var path = require('path');
var exec = require('child_process').exec;
var servidores = require('./servidores');

// Define the handlers
var handlers = {};

// Favicon
handlers.favicon = function(data, callback) {
	if (data.method == 'get') {
		helpers.getStaticAsset('favicon.ico', function(err, data) {
			if (!err && data) {
				callback(200, data, 'favicon');
			} else {
				callback(500);
			}
		});
	} else {
		callback(405, undefined, 'html');
	}
};

/* HTML handlers */

// Index handler
handlers.index = function(data, callback) {
	if (data.method == 'get') {
		var templateData = {
			'head.title': 'Node Pi Base',
			'head.description': 'Servidor base Node.js para Raspberry Pi',
			'body.title': 'Bienvenido',
		};
		helpers.getTemplate('index', templateData, function(err, str) {
			if (!err && str) {
				helpers.addUniversalTemplates(str, templateData, function(err, str) {
					if (!err && str) {
						callback(200, str, 'html');
					} else {
						callback(500, undefined, 'html');
					}
				});
			} else {
				callback(500, undefined, 'html');
			}
		});
	} else {
		callback(405, undefined, 'html');
	}
};

// Public assets
handlers.public = function(data, callback) {
	if (data.method == 'get') {
		var trimmedAssetName = data.trimmedPath.replace('public/', '').trim();
		if (trimmedAssetName.length > 0) {
			helpers.getStaticAsset(trimmedAssetName, function(err, data) {
				if (!err && data) {
					var contentType = 'plain';
					if (trimmedAssetName.indexOf('.css') > -1) { contentType = 'css'; }
					if (trimmedAssetName.indexOf('.js') > -1) { contentType = 'js'; }
					if (trimmedAssetName.indexOf('.png') > -1) { contentType = 'png'; }
					if (trimmedAssetName.indexOf('.jpeg') > -1) { contentType = 'jpeg'; }
					if (trimmedAssetName.indexOf('.jpg') > -1) { contentType = 'jpg'; }
					if (trimmedAssetName.indexOf('.ico') > -1) { contentType = 'favicon'; }
					if (trimmedAssetName.indexOf('.json') > -1) { contentType = 'toJson'; }
					callback(200, data, contentType);
				} else {
					callback(404);
				}
			});
		} else {
			callback(404);
		}
	} else {
		callback(405, undefined, 'html');
	}
};

handlers.SocketIoJs = function(data, callback) {
	if (data.method == 'get') {
		var trimmedAssetName = data.trimmedPath.trim();
		if (trimmedAssetName.length > 0) {
			helpers.getStaticAssetSocketIoJs(trimmedAssetName, function(err, data) {
				if (!err && data) {
					var contentType = 'plain';
					if (trimmedAssetName.indexOf('.css') > -1) { contentType = 'css'; }
					if (trimmedAssetName.indexOf('.js') > -1) { contentType = 'js'; }
					if (trimmedAssetName.indexOf('.png') > -1) { contentType = 'png'; }
					if (trimmedAssetName.indexOf('.jpeg') > -1) { contentType = 'jpeg'; }
					if (trimmedAssetName.indexOf('.ico') > -1) { contentType = 'favicon'; }
					if (trimmedAssetName.indexOf('.json') > -1) { contentType = 'toJson'; }
					callback(200, data, contentType);
				} else {
					callback(404, data);
				}
			});
		} else {
			callback(404);
		}
	} else {
		callback(405, undefined, 'html');
	}
};

// Notificación de escritorio (notify-send)
handlers.notificacion = function(data, callback) {
	var acceptableMethods = ['get'];
	if (acceptableMethods.indexOf(data.method) > -1) {
		handlers._notificacion[data.method](data, callback);
	} else {
		callback(405);
	}
};
handlers._notificacion = {};
handlers._notificacion.get = function(data, callback) {
	var mensaje = typeof(data.queryStringObject.mensaje) == 'string' && data.queryStringObject.mensaje.trim().length > 0 ? data.queryStringObject.mensaje.trim() : false;
	if (mensaje) {
		var myArray = mensaje.split('~');
		var nombre = myArray[0].replace(/<\/?[^>]+(>|$)/g, '');
		var elMensaje = myArray[1] ? myArray[1].replace(/<\/?[^>]+(>|$)/g, '') : 'No hay mensaje';
		exec('notify-send -i info ' + nombre + ' "' + elMensaje + '"', function(err, stdout, stderr) {
			if (!err) {
				callback(200, { 'OK': mensaje });
			} else {
				callback(500, { 'Error': 'Problemas con la notificación' });
			}
		});
	} else {
		callback(400, { 'Error': 'Missing required field' });
	}
};

// Subir BD MySQL
handlers.subir = function(data, callback) {
	var acceptableMethods = ['get'];
	if (acceptableMethods.indexOf(data.method) > -1) {
		handlers._subir[data.method](data, callback);
	} else {
		callback(405);
	}
};
handlers._subir = {};
handlers._subir.get = function(data, callback) {
	var dbname = data.queryStringObject.dbname && data.queryStringObject.dbname.trim().length > 3 ? data.queryStringObject.dbname.trim() : false;
	if (dbname) {
		var comando = 'mysql -u root -ptrilobites01 ' + dbname + ' < /var/www/' + dbname + '/' + dbname + '.sql';
		exec(comando, function(err, stdout, stderr) {
			if (!err) {
				callback(200, { 'dbname': dbname });
			} else {
				callback(500, err);
			}
		});
	} else {
		callback(400, { 'Error': 'Missing required field' });
	}
};

// Bajar BD MySQL
handlers.bajar = function(data, callback) {
	var acceptableMethods = ['get'];
	if (acceptableMethods.indexOf(data.method) > -1) {
		handlers._bajar[data.method](data, callback);
	} else {
		callback(405);
	}
};
handlers._bajar = {};
handlers._bajar.get = function(data, callback) {
	var dbname = data.queryStringObject.dbname && data.queryStringObject.dbname.trim().length > 3 ? data.queryStringObject.dbname.trim() : false;
	if (dbname) {
		var comando = 'mysqldump -u root -ptrilobites01 ' + dbname + ' > /var/www/' + dbname + '/' + dbname + '.sql';
		exec(comando, function(err, stdout, stderr) {
			if (!err) {
				callback(200, { 'dbname': dbname });
			} else {
				callback(500, err);
			}
		});
	} else {
		callback(400, { 'Error': 'Missing required field' });
	}
};

// Control de GPIO (luz/LED)
handlers.luz = function(data, callback) {
	var acceptableMethods = ['get'];
	if (acceptableMethods.indexOf(data.method) > -1) {
		handlers._luz[data.method](data, callback);
	} else {
		callback(405);
	}
};
handlers._luz = {};
handlers._luz.estado = 0;
handlers._luz.get = function(data, callback) {
	var Gpio = require('onoff').Gpio;
	var acceptableBombillos = [16, 12, 21, 20];
	var bombillo = Number(data.queryStringObject.bombillo) == Number(data.queryStringObject.bombillo) ? Number(data.queryStringObject.bombillo) : false;
	var comando = false;
	if (data.queryStringObject.comando) {
		comando = data.queryStringObject.comando.trim().length > 3 ? data.queryStringObject.comando.trim() : false;
	}
	if (bombillo) {
		var LED = new Gpio(bombillo, 'out');
		if (acceptableBombillos.indexOf(bombillo) > -1) {
			if (comando) {
				if (comando == 'encender') {
					LED.writeSync(1);
				} else {
					LED.writeSync(0);
				}
				LED.unexport();
				callback(200, { bombillo: bombillo, comando: comando });
			} else {
				if (this.estado) {
					LED.writeSync(0);
					this.estado = 0;
				} else {
					LED.writeSync(1);
					this.estado = 1;
				}
				callback(200, { bombillo: bombillo });
			}
		} else {
			callback(400, { 'Error': 'Bombillo no válido' });
		}
	} else {
		callback(400, { 'Error': 'Missing required field' });
	}
};

// Ping handler
handlers.ping = function(data, callback) {
	callback(200);
};

// Not found handler
handlers.notFound = function(data, callback) {
	callback(404);
};

// Export the module
module.exports = handlers;
