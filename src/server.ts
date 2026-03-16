import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import session from 'express-session';
import { join } from 'node:path';
import { ConfidentialClientApplication, Configuration, AuthorizationUrlRequest, AuthorizationCodeRequest } from '@azure/msal-node';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

const REDIRECT_URI = 'http://localhost:4200/auth/callback';
const SCOPES = ['user.read'];

const msalConfig: Configuration = {
  auth: {
    clientId: '81b44f16-843e-442f-8f70-fd334639f70e',
    authority: 'https://login.microsoftonline.com/5ab94687-8e60-489e-811b-ee0ff4bcb38e',
    clientSecret: process.env['MSAL_CLIENT_SECRET'],
  },
  system: {
    loggerOptions: {
      loggerCallback: (level, message, containsPii) => {
        if (containsPii) return;
        switch (level) {
          case 0: return console.error(message);
          case 1: return console.warn(message);
          case 2: return console.log(message);
          case 3: return console.debug(message);
        }
      },
    },
  },
};

const msalClient = new ConfidentialClientApplication(msalConfig);

const SERVER_PORT = process.env['PORT'] || 4000;
const REAL_API_URL = process.env['REAL_API_URL'] || 'https://real-api';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env['SESSION_SECRET'] || 'dev-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env['NODE_ENV'] === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000,
  },
}));

app.get('/auth/login', async (req, res) => {
  try {
    const authUrlRequest: AuthorizationUrlRequest = {
      scopes: SCOPES,
      redirectUri: REDIRECT_URI,
      prompt: 'select_account',
    };
    const authUrl = await msalClient.getAuthCodeUrl(authUrlRequest);
    res.redirect(authUrl);
  } catch (error) {
    console.error('Error generating auth URL:', error);
    res.status(500).send('Failed to generate auth URL');
  }
});

app.get('/auth/callback', async (req, res): Promise<void> => {
  const { code } = req.query;

  if (!code || typeof code !== 'string') {
    res.status(400).send('No authorization code received');
    return;
  }

  try {
    const tokenRequest: AuthorizationCodeRequest = {
      code,
      scopes: SCOPES,
      redirectUri: REDIRECT_URI,
    };

    const tokenResponse = await msalClient.acquireTokenByCode(tokenRequest);

    (req.session as any).accessToken = tokenResponse.accessToken;
    (req.session as any).account = tokenResponse.account;

    res.redirect('/');
  } catch (error) {
    console.error('Token exchange error:', error);
    res.status(500).send('Authentication failed');
  }
});

app.get('/auth/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
});

app.get('/auth/status', (req, res) => {
  const token = (req.session as any)?.accessToken;
  const account = (req.session as any)?.account;

  res.json({
    isAuthenticated: !!token,
    user: account ? {
      username: account.username,
      name: account.name,
      homeAccountId: account.homeAccountId,
    } : null,
  });
});

app.use(
  '/api/{*splat}',
  async (req, res): Promise<void> => {
    const token = (req.session as any)?.accessToken;

    if (!token) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    try {
      const path = req.params.splat || '';
      const targetUrl = `${REAL_API_URL}/api/${path}`;

      const headers: Record<string, string> = {
        'Authorization': `Bearer ${token}`,
      };
      if (req.headers['content-type']) {
        headers['Content-Type'] = req.headers['content-type'] as string;
      }

      const response = await fetch(targetUrl, {
        method: req.method,
        headers,
        body: req.method !== 'GET' && req.method !== 'HEAD' && req.body ? JSON.stringify(req.body) : undefined,
      });

      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await response.json();
        res.status(response.status).json(data);
      } else {
        const data = await response.text();
        res.status(response.status).send(data);
      }
    } catch (error) {
      console.error('Proxy error:', error);
      res.status(502).json({ error: 'Failed to proxy request to API' });
    }
  },
);

app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  app.listen(SERVER_PORT, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${SERVER_PORT}`);
  });
}

export const reqHandler = createNodeRequestHandler(app);
