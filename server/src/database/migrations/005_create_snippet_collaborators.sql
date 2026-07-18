CREATE TABLE IF NOT EXISTS snippet_collaborators (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  snippet_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  created_by BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY snippet_collaborators_snippet_user_unique (snippet_id, user_id),
  KEY snippet_collaborators_user_id_index (user_id),
  KEY snippet_collaborators_created_by_index (created_by),
  CONSTRAINT snippet_collaborators_snippet_id_foreign
    FOREIGN KEY (snippet_id)
    REFERENCES snippets (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT snippet_collaborators_user_id_foreign
    FOREIGN KEY (user_id)
    REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT snippet_collaborators_created_by_foreign
    FOREIGN KEY (created_by)
    REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARACTER SET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
