import { appConfig } from "../config/appConfig";
import { HttpError } from "../utils/httpError";

interface AuthResponse {
  access_token?: string;
  token?: string;
  accessToken?: string;
}

export class AffordmedAuthService {
  private cachedToken?: string;

  async getBearerToken(): Promise<string> {
    if (this.cachedToken) {
      return this.cachedToken;
    }

    if (appConfig.affordmedAccessToken) {
      this.cachedToken = appConfig.affordmedAccessToken;
      return this.cachedToken;
    }

    const authPayload = {
      companyName: "Affordmed",
      clientID: appConfig.affordmedClientId,
      clientSecret: appConfig.affordmedClientSecret,
      name: appConfig.affordmedOwnerName,
      email: appConfig.affordmedEmail,
      rollNo: appConfig.affordmedRollNo,
      accessCode: appConfig.affordmedAccessCode
    };

    const response = await fetch(`${appConfig.affordmedBaseUrl}/auth`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(authPayload)
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "No error body");
      throw new HttpError(
        502,
        `Unable to authenticate with Affordmed service: ${response.status} - ${errorBody}`
      );
    }

    const body = (await response.json()) as AuthResponse;
    const token = body.access_token ?? body.token ?? body.accessToken;

    if (!token) {
      throw new HttpError(502, "Affordmed auth response did not include a token");
    }

    this.cachedToken = token;
    return token;
  }
}

