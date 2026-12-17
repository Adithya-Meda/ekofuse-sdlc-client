variable "aws_region" {
  type        = string
  default     = "us-east-1"
  description = "AWS region for ECS Fargate and ECR"
}

variable "github_repo" {
  type        = string
  default     = "Adithya-Meda/ekofuse-microservices"
  description = "GitHub repository allowed to assume the OIDC deployment role"
}

variable "project_name" {
  type    = string
  default = "ekofuse"
}
