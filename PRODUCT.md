# Training requirements

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite is requested. React is the implementation choice for this preview.

## Users

Company training coordinators manage a shared set of training requirements with more specific obligations at department, area and task levels.

## Product Purpose

Make it possible to see and manage the training required for work at any of the four levels on one page.

## Capabilities and Constraints

Everyone has the general requirements. A department can contain several areas, each with its own tasks. Every level can have its own training. Coordinators can make exceptions to inherited requirements at lower levels.

The requirement is a curriculum made up of one or more trainings. Coordinators group required curricula into ordered phases for new hires. Areas can have their own phases. The training order inside a curriculum is shared wherever that curriculum is assigned.

## Preview assumptions

Training, phase order and exceptions carry down the hierarchy. Coordinators can restore a requirement or customize the sequence within a narrower branch. The organization and curricula are illustrative. A browser-local data store makes the preview interactive. Company branding, authentication and integration with production data remain open.

## Product Principles

- Keep the current place in the organization visible while editing.
- Show where each requirement is assigned and where changes apply.
- Keep the inherited set current automatically.
- Let coordinators drag phases, curricula and trainings directly in the plan. Each handle also offers keyboard and single-click controls. Give the last move an Undo action.
- Explain that changes to training order affect all assignments of that curriculum.
