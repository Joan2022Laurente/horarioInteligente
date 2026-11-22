/** profile.- API pública única. */
export { ProfileViewComponent } from './ui/containers/profile-view.component';
export { ProfileFacade } from './application/facades/profile.facade';
export { PROFILE_PROVIDERS } from './profile.providers';
export type { StudentProfileEntity, ProfileDraft } from './domain/entities/student-profile.entity';
export { PhoneNumber, CampusLocation, SocialLink } from './domain/value-objects/profile-value-objects';
