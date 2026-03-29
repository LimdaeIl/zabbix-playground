from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = Field(default="Zabbix Playground API", alias="APP_NAME")
    app_env: str = Field(default="local", alias="APP_ENV")

    mysql_host: str = Field(default="app-mysql", alias="MYSQL_HOST")
    mysql_port: int = Field(default=3306, alias="MYSQL_PORT")
    mysql_user: str = Field(default="appuser", alias="MYSQL_USER")
    mysql_password: str = Field(default="apppassword", alias="MYSQL_PASSWORD")
    mysql_database: str = Field(default="appdb", alias="MYSQL_DATABASE")

    zabbix_url: str = Field(
        default="http://zabbix-web-nginx:8080/api_jsonrpc.php",
        alias="ZABBIX_URL",
    )
    zabbix_user: str = Field(default="Admin", alias="ZABBIX_USER")
    zabbix_password: str = Field(default="zabbix", alias="ZABBIX_PASSWORD")

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
        populate_by_name=True,
    )


settings = Settings()
