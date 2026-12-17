import * as returnsService from '../services/returns.service.js';

export async function createReturn(req, res) {
  const item = await returnsService.createReturn(req.validated.body, req.user.id);
  res.status(201).json({ data: item });
}

export async function listReturns(req, res) {
  const result = await returnsService.listReturns(req.validated.query);
  res.status(200).json({ data: result.items, meta: result.meta });
}

export async function getReturnById(req, res) {
  const item = await returnsService.getReturnById(req.validated.params.id);
  res.status(200).json({ data: item });
}

export async function updateReturn(req, res) {
  const item = await returnsService.updateReturn(
    req.validated.params.id,
    req.validated.body,
    req.user.id
  );
  res.status(200).json({ data: item });
}

export async function assessReturn(req, res) {
  const item = await returnsService.assessReturn(
    req.validated.params.id,
    req.validated.body,
    req.user.id
  );
  res.status(200).json({ data: item });
}

export async function decideReturn(req, res) {
  const item = await returnsService.decideReturn(
    req.validated.params.id,
    req.validated.body,
    req.user.id
  );
  res.status(200).json({ data: item });
}

export async function transitionReturn(req, res) {
  const item = await returnsService.transitionReturn(
    req.validated.params.id,
    req.validated.body,
    req.user.id
  );
  res.status(200).json({ data: item });
}
