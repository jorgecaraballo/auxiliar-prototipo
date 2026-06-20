'use strict';

var environments = {};

environments.staging = {
    'httpPort': 8090,
    'httpsPort': 8091,
    'envName': 'staging',
    'hashingSecret': process.env.HASHING_SECRET || 'thisIsASecret',
    'twilio': {
        'accountSid': process.env.TWILIO_SID,
        'authToken': process.env.TWILIO_TOKEN,
        'fromPhone': process.env.TWILIO_PHONE
    },
    'templateGlobals': {
        'appName': 'auxiliar-prototipo',
        'baseUrl': 'http://localhost:8090/',
//        'body.title': 'El Título',
    }
};

var currentEnvironment = typeof(process.env.NODE_ENV) == 'string' ? process.env.NODE_ENV.toLowerCase() : '';
var environmentToExport = typeof(environments[currentEnvironment]) == 'object' ? environments[currentEnvironment] : environments.staging;

module.exports = environmentToExport;
