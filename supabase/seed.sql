SET session_replication_role = replica;

--
-- PostgreSQL database dump
--

-- \restrict QVaeV9ZJ8D49TpHJadO06nzFsREBs0Jw0qZ7cEPepFfKiJWGRmYe0wTa6c6uy25

-- Dumped from database version 17.6
-- Dumped by pg_dump version 17.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: audit_log_entries; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: custom_oauth_providers; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: flow_state; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: users; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

INSERT INTO "auth"."users" ("instance_id", "id", "aud", "role", "email", "encrypted_password", "email_confirmed_at", "invited_at", "confirmation_token", "confirmation_sent_at", "recovery_token", "recovery_sent_at", "email_change_token_new", "email_change", "email_change_sent_at", "last_sign_in_at", "raw_app_meta_data", "raw_user_meta_data", "is_super_admin", "created_at", "updated_at", "phone", "phone_confirmed_at", "phone_change", "phone_change_token", "phone_change_sent_at", "email_change_token_current", "email_change_confirm_status", "banned_until", "reauthentication_token", "reauthentication_sent_at", "is_sso_user", "deleted_at", "is_anonymous") VALUES
	('00000000-0000-0000-0000-000000000000', '1366404a-8bcf-4a25-8f16-2a0e946c3138', 'authenticated', 'authenticated', 'jonas.schick72@icloud.com', '$2a$10$wJFaiVIlsAza8BvKjaeI7.iRj7P9reFRkTpwyDLa3w8DIw/ijCgfa', '2026-08-25 22:17:56.479282+00', NULL, '', NULL, '', NULL, '', '', NULL, '2026-08-28 08:12:13.446454+00', '{"provider": "email", "providers": ["email"]}', '{"sub": "1366404a-8bcf-4a25-8f16-2a0e946c3138", "email": "jonas.schick72@icloud.com", "email_verified": true, "phone_verified": false}', NULL, '2026-08-25 22:17:56.476081+00', '2026-08-28 13:41:30.406829+00', NULL, NULL, '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false);


--
-- Data for Name: identities; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

INSERT INTO "auth"."identities" ("provider_id", "user_id", "identity_data", "provider", "last_sign_in_at", "created_at", "updated_at", "id") VALUES
	('1366404a-8bcf-4a25-8f16-2a0e946c3138', '1366404a-8bcf-4a25-8f16-2a0e946c3138', '{"sub": "1366404a-8bcf-4a25-8f16-2a0e946c3138", "email": "jonas.schick72@icloud.com", "email_verified": false, "phone_verified": false}', 'email', '2026-08-25 22:17:56.477979+00', '2026-08-25 22:17:56.478002+00', '2026-08-25 22:17:56.478002+00', '2665d8af-655b-44c7-a711-fbb176300602');


--
-- Data for Name: instances; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: oauth_clients; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: sessions; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: mfa_amr_claims; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: mfa_factors; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: mfa_challenges; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: oauth_authorizations; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: oauth_client_states; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: oauth_consents; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: one_time_tokens; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: sso_providers; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: saml_providers; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: saml_relay_states; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: sso_domains; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: webauthn_challenges; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: webauthn_credentials; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: profiles; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."profiles" ("id", "username", "first_name", "last_name", "phone_number", "date_of_birth", "avatar_extension", "avatar_updated_at", "created_at") VALUES
	('1366404a-8bcf-4a25-8f16-2a0e946c3138', 'joschick', 'Jonas', 'Schick', '01738926694', '2001-02-07', 'jpg', '2026-08-27 17:17:11.345+00', '2026-08-25 22:17:56.499861+00');


--
-- Data for Name: collections; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."collections" ("id", "user_id", "name", "is_public", "created_at") VALUES
	('c717ba2b-200f-4d3f-9958-7d9295bc4540', '1366404a-8bcf-4a25-8f16-2a0e946c3138', 'Test-Liste', false, '2026-08-28 12:11:29.773631+00');


--
-- Data for Name: public_books; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."public_books" ("id", "isbn", "title", "authors", "cover_path", "created_at", "publisher") VALUES
	('c8b739d4-8218-4cb2-8748-d981088042d4', '9781781100790', 'Harry Potter und der Feuerkelch', '{"J.K. Rowling"}', NULL, '2026-08-26 08:48:51.305069+00', 'Demo'),
	('512f6c2d-a4b7-46a8-9c28-8dd3b9bcbaf3', '9783608107135', 'Der Herr der Ringe. Bd. 1 - Die Gefährten', '{"J.R.R. Tolkien"}', NULL, '2026-08-26 09:14:51.710351+00', 'Demo'),
	('ea72dfac-ec64-4042-963a-dc24a922bbe0', '9783161484278', 'Das Alte Testament als christliche Bibel in orthodoxer und westlicher Sicht', '{"Ivan Z. Dimitrov"}', NULL, '2026-08-26 09:29:21.777529+00', 'Demo'),
	('6d0dd472-398e-4d61-9fbb-e90a5be42b75', '9783843716727', 'QualityLand', '{"Marc-Uwe Kling"}', NULL, '2026-08-26 09:35:54.344324+00', 'Demo'),
	('7dabc6ed-86f0-4951-b42a-cbc982f3eeca', '9783862722716', 'Tintenwelt 1. Tintenherz', '{"Cornelia Funke"}', NULL, '2026-08-27 17:18:55.944511+00', 'Demo'),
	('b7f0c3c1-893f-426c-b301-bdac38807c3e', '9783473586745', 'Never Trust Your Fake Husband ("Ich bin begeistert!"- Ali Hazelwood über Never Trust Your Fake Husband)', '{"Ally Carter"}', NULL, '2026-08-28 09:29:48.265146+00', 'Demo'),
	('ecfca14e-1244-4067-9e9c-b5dca6d09aca', '9783473512805', 'Never Trust Your Fake Husband', '{"Ally Carter"}', NULL, '2026-08-28 09:31:42.996334+00', 'Demo'),
	('007692ed-8af1-48f7-89b5-dbd3cad2985e', '9783808516768', 'Tabellenbuch Metall', '{"Roland Gomeringer","Max Heinzler","Roland Kilgus","Volker Menges"}', '007692ed-8af1-48f7-89b5-dbd3cad2985e.png', '2026-08-26 09:02:44.570424+00', 'Demo');


--
-- Data for Name: user_books; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."user_books" ("id", "user_id", "public_book_id", "page_count", "language", "format", "cover_path", "rating", "notes", "reading_status", "started_at", "finished_at", "created_at", "updated_at") VALUES
	('32dc086c-3753-4b1c-8ca6-e7cecce8382b', '1366404a-8bcf-4a25-8f16-2a0e946c3138', 'c8b739d4-8218-4cb2-8748-d981088042d4', 828, 'de', 'Taschenbuch', NULL, 5, NULL, 'reading', NULL, NULL, '2026-08-26 08:54:05.757487+00', '2026-08-26 09:11:38.352017+00'),
	('d497e977-ecb8-4d75-858a-11d7bbfbbd86', '1366404a-8bcf-4a25-8f16-2a0e946c3138', '007692ed-8af1-48f7-89b5-dbd3cad2985e', 478, 'de', NULL, NULL, NULL, NULL, 'want_to_read', NULL, NULL, '2026-08-26 09:12:29.989725+00', '2026-08-26 09:12:29.989725+00'),
	('3474bd78-a062-46fd-8011-24242a46d0e3', '1366404a-8bcf-4a25-8f16-2a0e946c3138', '512f6c2d-a4b7-46a8-9c28-8dd3b9bcbaf3', 409, 'de', NULL, NULL, NULL, NULL, 'want_to_read', NULL, NULL, '2026-08-26 09:14:51.725102+00', '2026-08-26 09:14:51.725102+00'),
	('858722f6-24e3-46fe-8dd2-ff161755fcca', '1366404a-8bcf-4a25-8f16-2a0e946c3138', 'ea72dfac-ec64-4042-963a-dc24a922bbe0', 458, 'de', NULL, NULL, NULL, NULL, 'want_to_read', NULL, NULL, '2026-08-26 09:29:21.797099+00', '2026-08-26 09:29:21.797099+00'),
	('13b0d68d-60d9-4dd9-884e-48519da45655', '1366404a-8bcf-4a25-8f16-2a0e946c3138', '6d0dd472-398e-4d61-9fbb-e90a5be42b75', 322, 'de', NULL, NULL, NULL, NULL, 'want_to_read', NULL, NULL, '2026-08-26 09:35:54.363491+00', '2026-08-26 09:35:54.363491+00'),
	('277bc9f5-7e0a-4d77-ab68-3393414b98f6', '1366404a-8bcf-4a25-8f16-2a0e946c3138', '7dabc6ed-86f0-4951-b42a-cbc982f3eeca', 493, 'de', NULL, NULL, 5, NULL, 'reading', NULL, NULL, '2026-08-27 17:18:56.220402+00', '2026-08-27 22:46:32.557206+00'),
	('ab7c30dc-95fe-44cb-bed8-85d0646a4f56', '1366404a-8bcf-4a25-8f16-2a0e946c3138', 'b7f0c3c1-893f-426c-b301-bdac38807c3e', 500, 'de', 'Taschenbuch', NULL, NULL, NULL, 'reading', NULL, NULL, '2026-08-28 09:29:48.34646+00', '2026-08-28 09:30:33.796607+00'),
	('7b2ef4e0-8800-49ac-a41c-abc712eba253', '1366404a-8bcf-4a25-8f16-2a0e946c3138', 'ecfca14e-1244-4067-9e9c-b5dca6d09aca', 366, 'de', NULL, NULL, NULL, NULL, 'reading', NULL, NULL, '2026-08-28 09:31:43.082533+00', '2026-08-28 09:32:03.948801+00');


--
-- Data for Name: collection_items; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: reading_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: buckets; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--

INSERT INTO "storage"."buckets" ("id", "name", "owner", "created_at", "updated_at", "public", "avif_autodetection", "file_size_limit", "allowed_mime_types", "owner_id", "type") VALUES
	('avatars', 'avatars', NULL, '2026-08-25 22:09:48.700042+00', '2026-08-25 22:09:48.700042+00', false, false, 52428800, '{image/*}', NULL, 'STANDARD'),
	('private-covers', 'private-covers', NULL, '2026-08-25 22:29:51.12241+00', '2026-08-25 22:29:51.12241+00', false, false, 52428800, '{image/*}', NULL, 'STANDARD'),
	('public-covers', 'public-covers', NULL, '2026-08-25 22:30:37.61037+00', '2026-08-25 22:30:37.61037+00', true, false, 52428800, '{image/*}', NULL, 'STANDARD');


--
-- Data for Name: buckets_analytics; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: buckets_vectors; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: iceberg_namespaces; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: iceberg_tables; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: objects; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--

INSERT INTO "storage"."objects" ("id", "bucket_id", "name", "owner", "created_at", "updated_at", "last_accessed_at", "metadata", "version", "owner_id", "user_metadata") VALUES
	('c26616d6-b1c7-4781-b257-95212eaf8ccf', 'avatars', '1366404a-8bcf-4a25-8f16-2a0e946c3138/avatar.jpg', '1366404a-8bcf-4a25-8f16-2a0e946c3138', '2026-08-25 22:25:16.026803+00', '2026-08-27 17:17:11.373032+00', '2026-08-25 22:25:16.026803+00', '{"eTag": "\"d0c38ce7be716b7d0297754763302b62\"", "size": 160672, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-08-27T17:17:11.369Z", "contentLength": 160672, "httpStatusCode": 200}', 'f5ee3f9d-9f99-4251-8b26-265a0b83ab45', '1366404a-8bcf-4a25-8f16-2a0e946c3138', '{}'),
	('49a3b4c6-d8df-4640-b7ff-ae7cc1a39cd6', 'public-covers', '007692ed-8af1-48f7-89b5-dbd3cad2985e.png', NULL, '2026-08-28 13:12:25.491481+00', '2026-08-28 13:12:53.975865+00', '2026-08-28 13:12:25.491481+00', '{"eTag": "\"a3d9d6c2d960ffe1fb7600562c60306e\"", "size": 128633, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-08-28T13:12:53.972Z", "contentLength": 128633, "httpStatusCode": 200}', 'bb507bb8-3461-4f3a-b4a2-7009ec0699fd', NULL, NULL);


--
-- Data for Name: s3_multipart_uploads; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: s3_multipart_uploads_parts; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: vector_indexes; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: hooks; Type: TABLE DATA; Schema: supabase_functions; Owner: supabase_functions_admin
--



--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE SET; Schema: auth; Owner: supabase_auth_admin
--

SELECT pg_catalog.setval('"auth"."refresh_tokens_id_seq"', 30, true);


--
-- Name: reading_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."reading_logs_id_seq"', 37, true);


--
-- Name: hooks_id_seq; Type: SEQUENCE SET; Schema: supabase_functions; Owner: supabase_functions_admin
--

SELECT pg_catalog.setval('"supabase_functions"."hooks_id_seq"', 1, false);


--
-- PostgreSQL database dump complete
--

-- \unrestrict QVaeV9ZJ8D49TpHJadO06nzFsREBs0Jw0qZ7cEPepFfKiJWGRmYe0wTa6c6uy25

RESET ALL;
