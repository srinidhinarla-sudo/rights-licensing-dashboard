import { Router } from "express";
import { TERRITORIES } from "@rld/shared";

export const territoryRouter = Router();

territoryRouter.get("/", (_req, res) => {
  res.json(TERRITORIES);
});
