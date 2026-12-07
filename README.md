# Campus Connect API

[Live API](https://flat-finder-sandy.vercel.app/) · [Database health](https://flat-finder-sandy.vercel.app/health) · [Try all APIs in the sandbox](https://flat-finder-sandy.vercel.app/demo/api)

The live API and portfolio demo use the same Vercel project. The API sandbox simulates all 22 API operations with fictional browser-session data; it does not write to the production database, send real email, or upload files to Cloudinary.

Campus Connect is an Express and MongoDB API for student housing listings, saved apartments, and messaging between students and renters.

[40-second API demo using test data](docs/campus-connect-demo.mp4)

## Run locally

1. Install Node.js 22.18 or later and start MongoDB. To run both services with Docker, see the [operations guide](docs/OPERATIONS.md).
2. Copy `.env.example` to `.env`. Set `CONNECTION_URL` and generate a unique JWT signing key with `node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(32).toString('hex'))"`.
3. Run `npm ci` and `npm start`. The default API URL is `http://localhost:3000`. Request `/health` to check MongoDB readiness.

Set `CLOUD_NAME`, `API_KEY`, and `API_SECRET` for image uploads. For registration and account recovery emails, configure `EMAIL` and `EMAILPASSWORD` for Gmail SMTP, or `RESEND_API_KEY` and `EMAIL_FROM` for Resend HTTPS. `EMAIL_FROM` must use a sender permitted by Resend. The email and image integrations are optional for startup and required by the routes that use them.

On Render, you can also use the Gmail API over HTTPS without a Resend sending domain. Enable the Gmail API in Google Cloud and authorize the sending mailbox with the `https://www.googleapis.com/auth/gmail.send` scope and offline access. Set `EMAIL`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, and `GMAIL_REFRESH_TOKEN` on the service. When Gmail OAuth settings are present, the application uses Gmail for both account activation and password reset. Keep credentials in the host environment. OAuth projects in external testing mode can issue refresh tokens that expire after seven days. For a lasting deployment, use a Google OAuth audience and publishing mode appropriate for your sender account. [Google setup documentation](https://developers.google.com/identity/protocols/oauth2/web-server#offline).

Use `PUBLIC_BASE_URL` to set the public origin in account activation links when needed. Set `CORS_ORIGINS` to the comma-separated browser origins allowed to call the API. Tools such as curl and Postman can connect without sending an `Origin` header.

## Authentication

Register with `FirstName`, `LastName`, `email`, `password`, and `role` (`user` or `renter`). Open the activation link delivered by email, then log in. Supply the returned JWT as `Authorization: Bearer <token>`. Existing clients can use the `token` header with their configured prefix.

## Endpoints

| Method | Path | Access and inputs |
| --- | --- | --- |
| GET | `/` | Public. Identifies the API and links to readiness. |
| GET | `/health` | Public. Returns HTTP 200 when MongoDB is ready or 503 when it is unavailable. |
| POST | `/auth/register` | Public. Registers an account and sends the activation email. |
| GET | `/auth/confirmEmail/:activationCode` | Public. Activates an account using the token delivered in the link. |
| POST | `/auth/login` | Public. Takes `email` and `password` and returns a JWT. |
| PATCH | `/auth/forgetCode` | Public. Takes `email` and requests a reset code. |
| PATCH | `/auth/resetPassword` | Public. Takes `email`, five-digit `forgetCode`, `password`, and `confirmPassword`. |
| POST | `/api/apartments/addApartment` | Renter. Multipart `address`, `noOfRooms`, `area`, `price`, `city`, `country`, and `image`. Optional `description`, `availability`, and `location`. |
| GET | `/api/apartments/getApartments` | Authenticated. Lists apartments. |
| GET | `/api/apartments/getApartmentById/:id` | Authenticated. Loads an apartment by its MongoDB ID. |
| PUT | `/api/apartments/updateApartment/:id` | Renter who owns the listing. Takes mutable apartment fields as JSON. |
| DELETE | `/api/apartments/deleteApartment/:id` | Renter who owns the listing. Deletes the apartment and its image records. |
| GET | `/api/apartments/SearchByCity?city=…` | Authenticated. Searches apartments by city. |
| POST | `/image/upload` | Renter who owns the listing. Multipart `apartment_id` and `image`. |
| GET | `/image/:id` | Authenticated. Loads an image record by its MongoDB ID. |
| DELETE | `/image/:id` | Renter who owns the listing. Deletes an image by its MongoDB ID. |
| POST | `/saved/toggle/:apartmentId` | Authenticated. Toggles an apartment in the caller's saved list. |
| GET | `/saved/all` | Authenticated. Lists the caller's saved apartments. |
| GET | `/saved/SearchSavedApartmentByCity?city=…` | Authenticated. Searches the caller's saved apartments by city. |
| POST | `/message/send` | Authenticated. Takes `receiverEmail` and `content`. The caller is the sender. |
| GET | `/message/chat/:user1/:user2` | Authenticated participant. Loads the conversation between the two account IDs. |
| GET | `/message/messages/:id` | Authenticated. Loads the caller's chat overview using their own account ID. |

Import the [Postman collection](postman/Campus-Connect.postman_collection.json). Set `baseUrl` and fill the local variables for the account, token, and resource IDs. Select a local JPEG or PNG up to 5 MiB when testing a multipart request.

## Checks and operations

Run `npm ci`, `npm run lint`, `npm test`, and `docker build -t campus-connect:local .`. See the [operations guide](docs/OPERATIONS.md) for Docker, environment settings, demo data, backups, restoration, deployment verification, and rollback.

## TypeScript routes

The health check, apartment listing, and city search handlers use TypeScript. Node.js 22.18 or later runs these files directly. Run `npm run typecheck` to check the route types.
