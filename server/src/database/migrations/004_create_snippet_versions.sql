CREATE TABLE IF NOT EXISTS snippet_versions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  snippet_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  version_number INT UNSIGNED NOT NULL,
  title VARCHAR(150) NOT NULL,
  language VARCHAR(50) NOT NULL,
  code MEDIUMTEXT NOT NULL,
  change_type VARCHAR(30) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY snippet_versions_snippet_id_version_unique (
    snippet_id,
    version_number
  ),
  KEY snippet_versions_user_id_created_at_index (user_id, created_at),
  KEY snippet_versions_snippet_id_created_at_index (snippet_id, created_at),
  CONSTRAINT snippet_versions_snippet_id_foreign
    FOREIGN KEY (snippet_id)
    REFERENCES snippets (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT snippet_versions_user_id_foreign
    FOREIGN KEY (user_id)
    REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARACTER SET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
