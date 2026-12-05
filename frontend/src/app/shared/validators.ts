import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Date du jour au format yyyy-MM-dd (heure locale, comme <input type="date">). */
export function todayIso(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/**
 * Validateur SIMPLE (sur un seul champ) : la date ne doit pas être dans le futur.
 * Règle du cahier : dateMiseEnService "pas dans le futur".
 * Les dates ISO (yyyy-MM-dd) se comparent correctement comme du texte.
 */
export const notInFuture: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value as string | null;
  return value && value > todayIso() ? { dateFutur: true } : null;
};

/**
 * Validateur CROISÉ (sur un FormGroup, il compare 2 champs) : RG-03
 * "La date de réalisation ne peut pas précéder la date planifiée".
 * On le branche sur le groupe, pas sur un champ : { validators: dateRealisationApresPlanifiee }.
 * L'erreur est posée sur le GROUPE, sous la clé 'dateAvantPlanification'.
 */
export const dateRealisationApresPlanifiee: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const planifiee = group.get('datePlanifiee')?.value as string | null;
  const realisation = group.get('dateRealisation')?.value as string | null;
  return planifiee && realisation && realisation < planifiee ? { dateAvantPlanification: true } : null;
};

/**
 * Transforme les erreurs d'un champ en message lisible.
 * N'affiche rien tant que l'utilisateur n'a pas touché le champ (touched / dirty).
 */
export function errorMessage(control: AbstractControl | null): string | null {
  if (!control || !control.errors || !(control.touched || control.dirty)) return null;
  const e = control.errors;
  if (e['required']) return 'Ce champ est obligatoire.';
  if (e['email']) return 'Adresse e-mail invalide.';
  if (e['min']) return `La valeur doit être supérieure ou égale à ${e['min'].min}.`;
  if (e['maxlength']) return `Maximum ${e['maxlength'].requiredLength} caractères.`;
  if (e['dateFutur']) return 'La date ne peut pas être dans le futur.';
  return 'Valeur invalide.';
}
