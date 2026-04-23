const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const GitHubStrategy = require("passport-github2").Strategy;

const User = require("../models/User");

function requireEnv(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name}`);
  return v;
}

function setupPassport() {
  // Google OAuth
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackURL: process.env.GOOGLE_CALLBACK_URL || "/api/auth/google/callback"
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const googleId = profile.id;
            const email =
              (profile.emails && profile.emails[0] && profile.emails[0].value) || "";
            const name = profile.displayName || "";

            let user =
              (await User.findOne({ "providers.google.id": googleId })) ||
              (email ? await User.findOne({ email: email.toLowerCase() }) : null);

            if (!user) {
              user = await User.create({
                email: email ? email.toLowerCase() : undefined,
                name,
                providers: { google: { id: googleId }, github: { id: "" } }
              });
            } else {
              user.providers = user.providers || { google: { id: "" }, github: { id: "" } };
              user.providers.google = { id: googleId };
              if (email && !user.email) user.email = email.toLowerCase();
              if (name && !user.name) user.name = name;
              await user.save();
            }

            return done(null, user);
          } catch (err) {
            return done(err);
          }
        }
      )
    );
  }

  // GitHub OAuth
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    passport.use(
      new GitHubStrategy(
        {
          clientID: process.env.GITHUB_CLIENT_ID,
          clientSecret: process.env.GITHUB_CLIENT_SECRET,
          callbackURL: process.env.GITHUB_CALLBACK_URL || "/api/auth/github/callback"
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const githubId = String(profile.id);
            const email =
              (profile.emails && profile.emails[0] && profile.emails[0].value) || "";
            const name = profile.displayName || profile.username || "";

            let user =
              (await User.findOne({ "providers.github.id": githubId })) ||
              (email ? await User.findOne({ email: email.toLowerCase() }) : null);

            if (!user) {
              user = await User.create({
                email: email ? email.toLowerCase() : undefined,
                name,
                providers: { github: { id: githubId }, google: { id: "" } }
              });
            } else {
              user.providers = user.providers || { google: { id: "" }, github: { id: "" } };
              user.providers.github = { id: githubId };
              if (email && !user.email) user.email = email.toLowerCase();
              if (name && !user.name) user.name = name;
              await user.save();
            }

            return done(null, user);
          } catch (err) {
            return done(err);
          }
        }
      )
    );
  }
}

module.exports = { setupPassport, requireEnv };


