output "cluster_name" {
  value = aws_ecs_cluster.main.name
}

output "staging_service_name" {
  value = aws_ecs_service.env["staging"].name
}

output "production_service_name" {
  value = aws_ecs_service.env["production"].name
}

output "github_oidc_role_arn" {
  value = aws_iam_role.github_oidc.arn
}

output "execution_role_arn" {
  value = aws_iam_role.ecs_execution.arn
}

output "task_role_arn" {
  value = aws_iam_role.ecs_task.arn
}

output "ecr_repository_urls" {
  value = { for k, v in aws_ecr_repository.services : k => v.repository_url }
}
