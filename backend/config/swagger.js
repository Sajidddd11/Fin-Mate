const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Finmate API',
      version: '1.0.0',
      description: 'Personal AI Powered Finance Management System API',
      contact: {
        name: 'Sajid Shahriar Islam',
      },
    },
    servers: [
      {
        url: '/api',
        description: 'API Server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./routes/*.js', './config/tags.js'], // Path to the API routes and tags
};

const specs = swaggerJsdoc(options);

module.exports = specs; 